package main

import "testing"

func TestUpdate(t *testing.T) {
	first, second := Item{Title: "1", URL: "/1"}, Item{Title: "2", URL: "/2"}
	var history History

	if got := history.update(Result{Feed: Feed{Items: []Item{first}}}); got != 0 {
		t.Errorf("初めて確かめたときの新しい記事 = %d件、期待した値は0件", got)
	}
	if got := history.update(Result{Feed: Feed{Items: []Item{second, first}}}); got != 1 {
		t.Errorf("増えた記事 = %d件、期待した値は1件", got)
	}
	if !history.Items[0].Unread || history.Items[1].Unread {
		t.Errorf("未読の付き方が違う: %+v", history.Items)
	}
	if got := history.update(Result{Err: errNotFeed}); got != 0 || len(history.Items) != 2 {
		t.Errorf("読めなかったときに、覚えた記事が変わった: %+v", history)
	}
}

func TestUpdateFromEmpty(t *testing.T) {
	var history History
	history.update(Result{}) // 記事が、まだ1件も無いサイト
	if got := history.update(Result{Feed: Feed{Items: []Item{{Title: "1"}}}}); got != 1 {
		t.Errorf("最初の記事 = %d件、期待した値は1件", got)
	}
}
