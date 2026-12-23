package main

import (
	"context"
	"sync"
	"time"
)

const (
	siteTimeout = 10 * time.Second // 1つのサイトを待つ時間
	maxParallel = 4                // 同時に取りに行くサイトの数
)

// Resultは、1つのサイトを確かめた結果。
type Result struct {
	Site Site
	Feed Feed
	Err  error
}

// checkAllは、全部のサイトを同時に確かめる。結果は、sitesと同じ順に並ぶ。
func checkAll(ctx context.Context, sites []Site) []Result {
	results := make([]Result, len(sites))
	slots := make(chan struct{}, maxParallel)
	var wg sync.WaitGroup
	for i, site := range sites {
		wg.Go(func() {
			slots <- struct{}{}
			defer func() { <-slots }()

			ctx, cancel := context.WithTimeout(ctx, siteTimeout)
			defer cancel()
			feed, err := fetchFeed(ctx, site.URL)
			results[i] = Result{Site: site, Feed: feed, Err: err}
		})
	}
	wg.Wait()
	return results
}
