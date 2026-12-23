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
	for _, site := range sites {
		fmt.Println(site.Name)
		feed, err := fetchFeed(site.URL)
		if err != nil {
			return err
		}
		for _, item := range feed.Items {
			fmt.Printf("  %s（%s）\n", item.Title, ago(item.Date, now))
		}
	}
	return nil
}
