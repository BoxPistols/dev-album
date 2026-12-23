package main

import (
	"fmt"
	"html"
	"strings"
	"sync"
	"time"
)

// siteは、練習用のサイト1つ分。
type site struct {
	path  string
	name  string
	kind  string        // フィードの形
	delay time.Duration // 返事をするまでの時間
	posts []post
	next  []string // 「記事を足す」で足す題名
}

type post struct {
	id    string // URLの最後に付ける。動かし直しても、前に足した記事と重ならないようにする
	title string
	at    time.Time
}

const base = "http://localhost:9000/"

var (
	mu    sync.Mutex // postsを読み書きする間、ロックする
	sites = []*site{
		{path: "cafe", name: "駅前カフェ", kind: "rss", delay: 300 * time.Millisecond,
			posts: posts("冬のブレンドを始めました", 3, "年末年始の営業時間", 26),
			next:  []string{"焼きりんごのタルトが焼けました", "きょうは17時に閉店します"}},
		{path: "library", name: "みなみ図書館", kind: "atom", delay: 800 * time.Millisecond,
			posts: posts("新しく入った本（12月）", 5, "おはなし会のお知らせ", 50),
			next:  []string{"予約の本が届いた方へ", "雪のため、返却ポストを閉めます"}},
		{path: "photo", name: "散歩の写真帖", kind: "rdf", delay: 1200 * time.Millisecond,
			posts: posts("川沿いのいちょう", 20, "朝の商店街", 70),
			next:  []string{"雪の日の公園", "夕方の港"}},
		{path: "bread", name: "角のパン屋", kind: "rss", delay: 500 * time.Millisecond,
			posts: posts("くるみパンの日", 1, "シュトレンの予約を受け付けます", 96),
			next:  []string{"食パンが焼き上がりました", "あしたはお休みです"}},
	}
)

// postsは、動かした時刻から逆算した日時で、記事を2件作る。
func posts(title1 string, hours1 int, title2 string, hours2 int) []post {
	ago := func(hours int) time.Time {
		return time.Now().Add(-time.Duration(hours) * time.Hour)
	}
	return []post{{"2", title1, ago(hours1)}, {"1", title2, ago(hours2)}}
}

// addPostは、記事を1件足して、その題名を返す。
func (s *site) addPost() string {
	mu.Lock()
	defer mu.Unlock()
	title := s.next[len(s.posts)%len(s.next)]
	now := time.Now()
	s.posts = append([]post{{fmt.Sprint(now.UnixMilli()), title, now}}, s.posts...)
	return title
}

// feedは、記事の一覧を、サイトごとの形で書き出す。
func (s *site) feed() string {
	mu.Lock()
	defer mu.Unlock()
	var head, item, foot, layout string
	switch s.kind {
	case "rss":
		head = `<rss version="2.0"><channel><title>%s</title>`
		item = `<item><title>%s</title><link>%s</link><pubDate>%s</pubDate></item>`
		foot, layout = `</channel></rss>`, time.RFC1123Z
	case "rdf":
		head = `<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel><title>%s</title></channel>`
		item = `<item><title>%s</title><link>%s</link><dc:date>%s</dc:date></item>`
		foot, layout = `</rdf:RDF>`, time.RFC3339
	case "atom":
		head = `<feed xmlns="http://www.w3.org/2005/Atom"><title>%s</title>`
		item = `<entry><title>%s</title><link href="%s"/><updated>%s</updated></entry>`
		foot, layout = `</feed>`, time.RFC3339
	}
	var out strings.Builder
	fmt.Fprintf(&out, `<?xml version="1.0" encoding="UTF-8"?>`+"\n"+head+"\n", s.name)
	for _, p := range s.posts {
		link := base + s.path + "#" + p.id
		fmt.Fprintf(&out, "  "+item+"\n", html.EscapeString(p.title), link, p.at.Format(layout))
	}
	return out.String() + foot + "\n"
}
