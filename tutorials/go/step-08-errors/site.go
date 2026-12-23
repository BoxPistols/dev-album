package main

import "strings"

// Siteは、お気に入りのサイト1つ分。
type Site struct {
	URL  string
	Name string
}

// parseSiteは、sites.txtの1行を読む。空の行と、#で始まる行では、okがfalseになる。
func parseSite(line string) (site Site, ok bool) {
	line = strings.TrimSpace(strings.ReplaceAll(line, "\u3000", " "))
	if line == "" || strings.HasPrefix(line, "#") {
		return Site{}, false
	}
	address, name, found := strings.Cut(line, " ")
	if !found {
		return Site{URL: address, Name: address}, true
	}
	return Site{URL: address, Name: strings.TrimSpace(name)}, true
}
