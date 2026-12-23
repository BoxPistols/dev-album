package main

import (
	"context"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

const sample = `<rss version="2.0"><channel><title>試験のサイト</title>
<item><title>相対URL</title><link>/news/1</link></item>
<item><title>開けないURL</title><link>javascript:alert(1)</link></item>
</channel></rss>`

// newSiteは、テストの間だけ動くサイトを開く。
func newSite(t *testing.T) *httptest.Server {
	mux := http.NewServeMux()
	mux.HandleFunc("/feed", func(w http.ResponseWriter, r *http.Request) {
		io.WriteString(w, sample)
	})
	mux.HandleFunc("/silent", func(w http.ResponseWriter, r *http.Request) {
		<-r.Context().Done()
	})
	server := httptest.NewServer(mux)
	t.Cleanup(server.Close)
	return server
}

func TestFetchFeed(t *testing.T) {
	site := newSite(t)
	feed, err := fetchFeed(t.Context(), site.URL+"/feed")
	if err != nil {
		t.Fatal(err)
	}
	if got, want := feed.Items[0].URL, site.URL+"/news/1"; got != want {
		t.Errorf("記事のURL = %q、期待した値は%q", got, want)
	}
	if got := feed.Items[1].URL; got != "" {
		t.Errorf("開けないURLが残っている: %q", got)
	}
}

func TestFetchFeedFailure(t *testing.T) {
	site := newSite(t)
	if _, err := fetchFeed(t.Context(), site.URL+"/none"); !errors.Is(err, statusError(404)) {
		t.Errorf("無いページのエラー = %v", err)
	}
	ctx, cancel := context.WithTimeout(t.Context(), 50*time.Millisecond)
	defer cancel()
	if _, err := fetchFeed(ctx, site.URL+"/silent"); !errors.Is(err, context.DeadlineExceeded) {
		t.Errorf("返事の無いサイトのエラー = %v", err)
	}
}
