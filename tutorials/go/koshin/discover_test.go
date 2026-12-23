package main

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"slices"
	"testing"
	"time"
)

func TestFeedLinks(t *testing.T) {
	const page = `<head>
<link rel="stylesheet" href="/style.css">
<link rel="alternate" type="application/rss+xml" title="RSS" href="/feed?a=1&amp;b=2">
<LINK REL=alternate TYPE='application/atom+xml' HREF='https://blog.example/atom.xml'>
</head>`
	base, _ := url.Parse("https://site.example/news/")
	want := []string{"https://site.example/feed?a=1&b=2", "https://blog.example/atom.xml"}
	if got := feedLinks(page, base); !slices.Equal(got, want) {
		t.Errorf("feedLinks = %q、期待した値は%q", got, want)
	}
}

func TestDiscoverFailure(t *testing.T) {
	mux := http.NewServeMux()
	for path, text := range map[string]string{
		"/plain":  "<p>フィードの無いページ</p>",
		"/old":    `<?xml version="1.0" encoding="EUC-JP"?><rss></rss>`,
		"/broken": "<rss><channel>",
		"/slow":   `<link type="application/rss+xml" href="/silent">`,
	} {
		mux.HandleFunc(path, func(w http.ResponseWriter, r *http.Request) { io.WriteString(w, text) })
	}
	mux.HandleFunc("/silent", func(w http.ResponseWriter, r *http.Request) { <-r.Context().Done() })
	site := httptest.NewServer(mux)
	t.Cleanup(site.Close)

	for path, want := range map[string]string{
		"/plain":  errNoFeed.Error(),
		"/old":    "文字コードがEUC-JPのフィードは読めません",
		"/broken": "1行目で、フィードの書き方が壊れています",
	} {
		if _, _, err := discover(t.Context(), site.URL+path); err == nil || reason(err) != want {
			t.Errorf("%sの理由 = %v、期待した文は%q", path, err, want)
		}
	}
	ctx, cancel := context.WithTimeout(t.Context(), 100*time.Millisecond)
	defer cancel()
	if _, _, err := discover(ctx, site.URL+"/slow"); !errors.Is(err, context.DeadlineExceeded) {
		t.Errorf("返事の無いリンク先のエラー = %v", err)
	}
}
