// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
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
		return err
	}

	now := time.Now()
	site := sites[0] // まず、1つ目のサイトだけを読む
	items, err := readRSS(site.URL)
	if err != nil {
		return err
	}
	fmt.Println(site.Name)
	for _, item := range items {
		fmt.Printf("  %s（%s）\n", item.Title, ago(item.Date, now))
	}
	return nil
}
