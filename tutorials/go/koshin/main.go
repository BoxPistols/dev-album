// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"context"
	"embed"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"runtime"
	"time"
)

//go:embed web
var files embed.FS

func main() {
	dir := flag.String("dir", "", "一覧を置くフォルダ（無ければ、OSの決めた場所）")
	every := flag.Duration("every", 30*time.Minute, "確かめる間隔")
	port := flag.String("port", "8321", "画面を開くポート番号")
	quiet := flag.Bool("quiet", false, "ブラウザを開かない")
	flag.Parse()

	if err := run(*dir, *every, *port, *quiet); err != nil {
		fmt.Fprintln(os.Stderr, "koshin:", err)
		os.Exit(1)
	}
}

func run(dir string, every time.Duration, port string, quiet bool) error {
	if every < 10*time.Second {
		return errors.New("-everyは、10秒より短くできません")
	}
	if dir == "" {
		config, err := os.UserConfigDir()
		if err != nil {
			return err
		}
		dir = filepath.Join(config, "koshin")
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	app, err := openApp(dir)
	if err != nil {
		return err
	}
	web, err := fs.Sub(files, "web")
	if err != nil {
		return err
	}

	listener, err := net.Listen("tcp", "127.0.0.1:"+port)
	if err != nil {
		return fmt.Errorf("ポート%sを使えません。もう動いていないか確かめてください: %w", port, err)
	}
	address := "http://localhost:" + port
	fmt.Println("更新チェッカー:", address)
	fmt.Println("一覧の場所:", dir)
	fmt.Println("止めるときはCtrl+C")
	if !quiet {
		openBrowser(address)
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	go app.watch(ctx, every)

	server := &http.Server{
		Handler: newServer(app, web),
		// 画面から頼まれた通信も、Ctrl+Cで取り消す
		BaseContext: func(net.Listener) context.Context { return ctx },
	}
	stopped := make(chan error, 1)
	go func() { stopped <- server.Serve(listener) }()
	select {
	case err := <-stopped: // ポートを使えないときなど
		return err
	case <-ctx.Done():
	}
	if err := server.Shutdown(context.Background()); err != nil {
		return err
	}
	fmt.Println("止めました")
	return nil
}

// openBrowserは、いつものブラウザで画面を開く。開けなくても、続ける。
func openBrowser(address string) {
	switch runtime.GOOS {
	case "darwin":
		exec.Command("open", address).Start()
	case "windows":
		exec.Command("rundll32", "url.dll,FileProtocolHandler", address).Start()
	default:
		exec.Command("xdg-open", address).Start()
	}
}
