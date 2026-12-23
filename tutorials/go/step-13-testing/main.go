// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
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
	histories, err := loadJSON[map[string]*History]("history.json")
	if errors.Is(err, fs.ErrNotExist) {
		histories = map[string]*History{} // 初めて動かすとき
	} else if err != nil {
		return fmt.Errorf("前回の結果を読めません: %w", err)
	}

	start := time.Now()
	for _, result := range checkAll(context.Background(), sites) {
		history := histories[result.Site.URL]
		if history == nil {
			history = &History{}
			histories[result.Site.URL] = history
		}
		fresh := history.update(result)
		fmt.Printf("%s: 新しい記事%d件\n", result.Site.Name, fresh)
		if history.Error != "" {
			fmt.Println("  読めませんでした:", history.Error)
		}
		for _, item := range history.Items[:fresh] {
			fmt.Printf("  %s（%s）\n", item.Title, ago(item.Date, start))
		}
	}
	fmt.Printf("%dサイトを%.1f秒で確かめました\n", len(sites), time.Since(start).Seconds())
	return saveJSON("history.json", histories)
}
