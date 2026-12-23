package main

import (
	"fmt"
	"time"
)

// agoは、tがnowからどれだけ前かを、短い言葉にする。
func ago(t, now time.Time) string {
	passed := now.Sub(t)
	switch {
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
