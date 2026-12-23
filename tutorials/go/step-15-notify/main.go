// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"net/http"
	"os"
	"os/signal"
	"time"
)

func main() {
	every := flag.Duration("every", 30*time.Minute, "確かめる間隔")
	flag.Parse()

	if err := run(*every); err != nil {
		fmt.Fprintln(os.Stderr, "koshin:", err)
		os.Exit(1)
	}
}

func run(every time.Duration) error {
	if every < 10*time.Second {
		return errors.New("-everyは、10秒より短くできません")
	}
	app, err := openApp(".")
	if err != nil {
		return err
	}
	fmt.Println("更新チェッカー: http://localhost:8321")
	fmt.Println("止めるときは Ctrl+C")

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt)
	defer stop()
	go app.watch(ctx, every)

	server := &http.Server{
		Addr:    "127.0.0.1:8321",
		Handler: newServer(app, os.DirFS("web")),
	}
	go func() {
		<-ctx.Done()
		server.Shutdown(context.Background())
	}()
	if err := server.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	fmt.Println("止めました")
	return nil
}
