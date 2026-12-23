package main

import (
	"bytes"
	"cmp"
	"context"
	"errors"
	"html"
	"io"
	"net/url"
	"regexp"
)

var (
	linkTag  = regexp.MustCompile(`(?is)<link\s[^>]*>`)
	feedType = regexp.MustCompile(`(?i)type\s*=\s*["']?application/(rss|atom)\+xml`)
	hrefAttr = regexp.MustCompile(`(?is)\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))`)
)

// commonPathsは、フィードによく使われる場所。
var commonPaths = []string{"/feed", "/rss", "/feed.xml", "/rss.xml", "/atom.xml", "/index.xml"}

// discoverは、サイトのURLからフィードを探し、フィードのURLと中身を返す。
func discover(ctx context.Context, address string) (string, Feed, error) {
	resp, err := get(ctx, address)
	if err != nil {
		return "", Feed{}, err
	}
	defer resp.Body.Close()
	page, err := io.ReadAll(io.LimitReader(resp.Body, maxBytes))
	if err != nil {
		return "", Feed{}, err
	}
	base := resp.Request.URL

	// 1. 渡されたURLが、フィードそのものか
	feed, err := readFeed(bytes.NewReader(page), base)
	if err == nil {
		return address, feed, nil
	}
	// 2. ページの中に、フィードへのリンクがあるか
	candidates := feedLinks(string(page), base)
	// 3. フィードによく使われる場所にあるか
	for _, path := range commonPaths {
		candidates = append(candidates, fullURL(base, path))
	}
	for _, candidate := range candidates {
		if feed, err := fetchFeed(ctx, candidate); err == nil {
			return candidate, feed, nil
		}
	}
	switch {
	case ctx.Err() != nil:
		return "", Feed{}, ctx.Err()
	case !errors.Is(err, errNotFeed): // フィードだけれど、読めなかった
		return "", Feed{}, err
	}
	return "", Feed{}, errNoFeed
}

// feedLinksは、HTMLの<link>から、フィードのURLを取り出す。
func feedLinks(page string, base *url.URL) []string {
	var links []string
	for _, tag := range linkTag.FindAllString(page, -1) {
		if !feedType.MatchString(tag) {
			continue
		}
		if href := hrefAttr.FindStringSubmatch(tag); href != nil {
			link := html.UnescapeString(cmp.Or(href[1], href[2], href[3]))
			if link = fullURL(base, link); link != "" {
				links = append(links, link)
			}
		}
	}
	return links
}
