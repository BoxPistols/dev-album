package main

import (
	"net/url"
	"strings"
)

// Siteは、お気に入りのサイト1つ分。
type Site struct {
	URL  string `json:"url"`
	Name string `json:"name"`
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

// siteURLは、画面で入れた文字を、サイトのURLとして整える。
func siteURL(text string) (string, error) {
	text = strings.TrimSpace(text)
	if !strings.Contains(text, "://") {
		text = "https://" + text
	}
	address, err := url.Parse(text)
	if err != nil || address.Host == "" || (address.Scheme != "http" && address.Scheme != "https") {
		return "", errBadURL
	}
	return address.String(), nil
}
