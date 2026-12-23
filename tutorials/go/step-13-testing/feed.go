package main

import (
	"cmp"
	"encoding/xml"
	"html"
	"io"
	"slices"
	"strings"
	"time"
)

// Itemは、記事1件。
type Item struct {
	Title  string    `json:"title"`
	URL    string    `json:"url"`
	Date   time.Time `json:"date,omitzero"`
	Unread bool      `json:"unread"`
}

// keyは、同じ記事かどうかを比べるための値。URLが無ければ、題名を使う。
func (i Item) key() string {
	return cmp.Or(i.URL, i.Title)
}

// Feedは、フィードを読んだ結果。どの形から読んでも同じになる。
type Feed struct {
	Title string
	Items []Item
}

// formatは、フィードの形ごとの型が持つ機能。
type format interface {
	feed() Feed
}

// parseFeedは、最初の要素の名前から形を見分けて、フィードを読む。
func parseFeed(r io.Reader) (Feed, error) {
	dec := xml.NewDecoder(r)
	dec.Strict = false
	dec.Entity = xml.HTMLEntity
	dec.CharsetReader = func(charset string, _ io.Reader) (io.Reader, error) {
		return nil, charsetError(charset)
	}
	root, err := findRoot(dec)
	if err != nil {
		return Feed{}, err
	}

	var f format
	switch root.Name.Local {
	case "rss":
		f = &rss2{}
	case "RDF":
		f = &rss1{}
	case "feed":
		f = &atom{}
	default:
		return Feed{}, errNotFeed
	}
	if err := dec.DecodeElement(f, &root); err != nil {
		return Feed{}, err
	}
	feed := f.feed()
	slices.SortStableFunc(feed.Items, func(a, b Item) int {
		return b.Date.Compare(a.Date)
	})
	return feed, nil
}

// findRootは、最初の要素まで読み進める。
func findRoot(dec *xml.Decoder) (xml.StartElement, error) {
	for {
		token, err := dec.Token()
		if err == io.EOF {
			return xml.StartElement{}, errNotFeed
		}
		if err != nil {
			return xml.StartElement{}, err
		}
		if start, ok := token.(xml.StartElement); ok {
			return start, nil
		}
	}
}

// rss2は、RSS 2.0の形。
type rss2 struct {
	Title string    `xml:"channel>title"`
	Items []rssItem `xml:"channel>item"`
}

// rss1は、RSS 1.0の形。記事がchannelの外に並ぶ。
type rss1 struct {
	Title string    `xml:"channel>title"`
	Items []rssItem `xml:"item"`
}

type rssItem struct {
	Title   string `xml:"title"`
	Link    string `xml:"link"`
	PubDate string `xml:"pubDate"`
	Date    string `xml:"date"`
}

func (f *rss2) feed() Feed { return rssFeed(f.Title, f.Items) }
func (f *rss1) feed() Feed { return rssFeed(f.Title, f.Items) }

func rssFeed(title string, items []rssItem) Feed {
	feed := Feed{Title: plain(title)}
	for _, item := range items {
		feed.Items = append(feed.Items, Item{
			Title: plain(item.Title),
			URL:   strings.TrimSpace(item.Link),
			Date:  parseDate(cmp.Or(item.PubDate, item.Date)),
		})
	}
	return feed
}

// atomは、Atomの形。URLが、linkの属性に入っている。
type atom struct {
	Title   string `xml:"title"`
	Entries []struct {
		Title string `xml:"title"`
		Links []struct {
			Rel  string `xml:"rel,attr"`
			Href string `xml:"href,attr"`
		} `xml:"link"`
		Published string `xml:"published"`
		Updated   string `xml:"updated"`
	} `xml:"entry"`
}

func (f *atom) feed() Feed {
	feed := Feed{Title: plain(f.Title)}
	for _, entry := range f.Entries {
		item := Item{
			Title: plain(entry.Title),
			Date:  parseDate(cmp.Or(entry.Published, entry.Updated)),
		}
		for _, link := range entry.Links {
			if link.Rel == "" || link.Rel == "alternate" {
				item.URL = strings.TrimSpace(link.Href)
				break
			}
		}
		feed.Items = append(feed.Items, item)
	}
	return feed
}

// plainは、題名の中の&amp;などを文字に戻し、改行と続いた空白を1つの空白にする。
func plain(text string) string {
	return strings.Join(strings.Fields(html.UnescapeString(text)), " ")
}
