package main

import (
	"fmt"
	"strings"
	"time"
)

// layoutsは、フィードで使われる日時の書き方。
var layouts = []string{
	"Mon, 2 Jan 2006 15:04:05 -0700",
	"Mon, 2 Jan 2006 15:04:05 MST",
	time.RFC3339,
	"2006-01-02",
}

// parseDateは、日時を読む。どの書き方にも合わなければ、ゼロ値を返す。
func parseDate(text string) time.Time {
	text = strings.TrimSpace(text)
	for _, layout := range layouts {
		if t, err := time.Parse(layout, text); err == nil {
			return t
		}
	}
	return time.Time{}
}

// agoは、tがnowからどれだけ前かを、短い言葉にする。
func ago(t, now time.Time) string {
	passed := now.Sub(t)
	switch {
	case t.IsZero():
		return "日時不明"
	case passed < time.Minute:
		return "たった今"
	case passed < time.Hour:
		return fmt.Sprintf("%d分前", int(passed.Minutes()))
	case passed < day:
		return fmt.Sprintf("%d時間前", int(passed.Hours()))
	case passed < week:
		return fmt.Sprintf("%d日前", int(passed/day))
	default:
		return t.Local().Format("2006年1月2日")
	}
}

const (
	day  = 24 * time.Hour
	week = 7 * day
)
