package main

import "strings"

// parseSiteは、sites.txtの1行を読む。空の行と、#で始まる行では、okがfalseになる。
func parseSite(line string) (place, name string, ok bool) {
	line = strings.TrimSpace(strings.ReplaceAll(line, "\u3000", " "))
	if line == "" || strings.HasPrefix(line, "#") {
		return "", "", false
	}
	place, name, found := strings.Cut(line, " ")
	if !found {
		return place, place, true
	}
	return place, strings.TrimSpace(name), true
}
