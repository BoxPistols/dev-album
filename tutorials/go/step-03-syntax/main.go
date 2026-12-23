// koshinは、お気に入りのサイトの新しい記事を知らせる、更新チェッカー。
package main

import (
	"fmt"
	"time"
)

func main() {
	now := time.Now()
	published := now.Add(-3 * time.Hour)
	fmt.Println("冬のブレンドを始めました", ago(published, now))
	fmt.Println("年末年始の営業時間", ago(now.Add(-26*time.Hour), now))
}
