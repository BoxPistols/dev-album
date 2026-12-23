// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"context"
	"fmt"
	"os"
	"time"
)

func main() {
	if err := run(); err != nil {
		fmt.Fprintln(os.Stderr, "koshin:", err)
		os.Exit(1)
	}
}

func run() error {
	sites, err := readSites("sites.txt")
	if err != nil {
		return fmt.Errorf("お気に入りを読めません: %w", err)
	}

	start := time.Now()
	for _, result := range checkAll(context.Background(), sites) {
		show(result, start)
	}
	fmt.Printf("%dサイトを%.1f秒で確かめました\n", len(sites), time.Since(start).Seconds())
	return nil
}

// showは、サイト1つ分の結果を表示する。
func show(result Result, now time.Time) {
	fmt.Println(result.Site.Name)
	if result.Err != nil {
		fmt.Println("  読めませんでした:", reason(result.Err))
		return
	}
	for _, item := range result.Feed.Items {
		fmt.Printf("  %s（%s）\n", item.Title, ago(item.Date, now))
	}
}
