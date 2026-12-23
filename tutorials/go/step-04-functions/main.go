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
}
