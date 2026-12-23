// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"fmt"
	"os"
)

func main() {
	count, err := listSites("sites.txt")
	if err != nil {
		fmt.Println("お気に入りを読めません:", err)
		os.Exit(1)
	}
	fmt.Printf("%dサイトを確かめます\n", count)

	// 記事は、次のページでフィードから読む。いまは、ここに書いておく
	seen := map[string]bool{"年末年始の営業時間": true}
	titles := []string{"焼きりんごのタルト", "冬のブレンド", "年末年始の営業時間"}
	for _, title := range pickNew(titles, seen) {
		fmt.Println("新しい記事:", title)
	}
}
