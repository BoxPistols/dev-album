// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"fmt"
	"net/http"
	"os"
)

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "koshin:", err)
		os.Exit(1)
	}
}

func run() error {
	app, err := openApp(".")
	if err != nil {
		return err
	}
	fmt.Println("更新チェッカー: http://localhost:8321")
	fmt.Println("止めるときは Ctrl+C")
	return http.ListenAndServe("127.0.0.1:8321", newServer(app, os.DirFS("web")))
}
