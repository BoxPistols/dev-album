package main

import (
	"net/url"
	"slices"
	"testing"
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
