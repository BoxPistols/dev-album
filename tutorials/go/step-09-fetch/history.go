package main

// pickNewは、まだ見ていない記事だけを選ぶ。
func pickNew(items []Item, seen map[string]bool) []Item {
	var fresh []Item
	for _, item := range items {
		if seen[item.key()] {
			continue
		}
		seen[item.key()] = true
		fresh = append(fresh, item)
	}
	return fresh
}
