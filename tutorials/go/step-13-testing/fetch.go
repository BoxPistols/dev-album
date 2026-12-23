package main

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"net/url"
)

// maxBytesは、1つのサイトから読む大きさの上限。
const maxBytes = 5 << 20

// getは、ページを取りに行く。使い終わったら、Bodyを閉じる。
func get(ctx context.Context, address string) (*http.Response, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, address, nil)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", errConnect, err)
	}
	req.Header.Set("User-Agent", "koshin/1.0")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return nil, fmt.Errorf("%w: %w", errConnect, err)
	}
	if resp.StatusCode != http.StatusOK {
		resp.Body.Close()
		return nil, statusError(resp.StatusCode)
	}
	return resp, nil
}

// fetchFeedは、フィードを取ってきて読む。
func fetchFeed(ctx context.Context, address string) (Feed, error) {
	resp, err := get(ctx, address)
	if err != nil {
		return Feed{}, err
	}
	defer resp.Body.Close()
	return readFeed(io.LimitReader(resp.Body, maxBytes), resp.Request.URL)
}

// readFeedは、フィードを読み、記事のURLを、baseをもとにした形へそろえる。
func readFeed(r io.Reader, base *url.URL) (Feed, error) {
	feed, err := parseFeed(r)
	if err != nil {
		return Feed{}, err
	}
	for i := range feed.Items {
		feed.Items[i].URL = fullURL(base, feed.Items[i].URL)
	}
	return feed, nil
}

// fullURLは、/news/1のような書き方を、https://から始まるURLにする。
// httpとhttpsのほかは、空にする。
func fullURL(base *url.URL, link string) string {
	full, err := base.Parse(link)
	if link == "" || err != nil || (full.Scheme != "http" && full.Scheme != "https") {
		return ""
	}
	return full.String()
}
