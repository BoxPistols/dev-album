package main

// Resultは、1つのサイトを確かめた結果。
type Result struct {
	Site Site
	Feed Feed
	Err  error
}

// checkAllは、全部のサイトを同時に確かめる。結果は、終わった順に並ぶ。
func checkAll(sites []Site) []Result {
	done := make(chan Result)
	for _, site := range sites {
		go func() {
			feed, err := fetchFeed(site.URL)
			done <- Result{Site: site, Feed: feed, Err: err}
		}()
	}
	var results []Result
	for range sites {
		results = append(results, <-done)
	}
	return results
}
