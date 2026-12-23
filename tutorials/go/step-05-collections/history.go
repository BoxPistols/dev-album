package main

// pickNewは、まだ見ていない記事だけを選ぶ。
func pickNew(titles []string, seen map[string]bool) []string {
	var fresh []string
	for _, title := range titles {
		if seen[title] {
			continue
		}
		seen[title] = true
		fresh = append(fresh, title)
	}
	return fresh
}
