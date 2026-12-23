package main

import (
	"cmp"
	"encoding/xml"
	"html"
	"os"
	"strings"
	"time"
)

// Itemは、記事1件。
type Item struct {
	Title string
	URL   string
	Date  time.Time
}

// keyは、同じ記事かどうかを比べるための値。URLが無ければ、題名を使う。
func (i Item) key() string {
	return cmp.Or(i.URL, i.Title)
}

// rss2は、RSS 2.0の形。
type rss2 struct {
	Title string    `xml:"channel>title"`
	Items []rssItem `xml:"channel>item"`
}

type rssItem struct {
	Title   string `xml:"title"`
	Link    string `xml:"link"`
	PubDate string `xml:"pubDate"`
}

// itemsは、RSSの記事を、Itemの並びにする。
func (f *rss2) items() []Item {
	var items []Item
	for _, item := range f.Items {
		items = append(items, Item{
			Title: plain(item.Title),
			URL:   strings.TrimSpace(item.Link),
			Date:  parseDate(item.PubDate),
		})
	}
	return items
}

// plainは、題名の中の&amp;などを文字に戻し、改行と続いた空白を1つの空白にする。
func plain(text string) string {
	return strings.Join(strings.Fields(html.UnescapeString(text)), " ")
}

// readRSSは、RSSのファイルから記事を読む。
func readRSS(path string) ([]Item, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var file rss2
	if err := xml.Unmarshal(data, &file); err != nil {
		return nil, err
	}
	return file.items(), nil
}
