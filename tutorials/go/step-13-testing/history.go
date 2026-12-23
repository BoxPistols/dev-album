package main

// keepItemsは、1つのサイトで覚えておく記事の数。フィードの記事が多いサイトでは、その2倍まで覚える。
const keepItems = 200

// Historyは、1つのサイトについて覚えておくこと。
type History struct {
	Read  bool   `json:"read"` // 1度でも読めたか
	Items []Item `json:"items"`
	Error string `json:"error,omitempty"`
}

// updateは、確かめた結果を足し、新しい記事の数を返す。
// 初めて読めたときは、いまある記事を、どれも既読として覚える。
func (h *History) update(result Result) int {
	if result.Err != nil {
		h.Error = reason(result.Err)
		return 0
	}
	h.Error = ""
	seen := make(map[string]bool)
	for _, item := range h.Items {
		seen[item.key()] = true
	}
	fresh := pickNew(result.Feed.Items, seen)
	if !h.Read {
		h.Read = true
		h.Items = fresh
		return 0
	}
	for i := range fresh {
		fresh[i].Unread = true
	}
	h.Items = append(fresh, h.Items...)
	limit := max(keepItems, 2*len(result.Feed.Items))
	h.Items = h.Items[:min(len(h.Items), limit)]
	return len(fresh)
}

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
