package main

import (
	"testing"
	"time"
)

func TestParseDate(t *testing.T) {
	want := time.Date(2026, 12, 2, 9, 0, 0, 0, time.UTC)
	tests := []struct {
		name string
		text string
	}{
		{"RSSの日時", "Wed, 02 Dec 2026 18:00:00 +0900"},
		{"日が1桁", "Wed, 2 Dec 2026 18:00:00 +0900"},
		{"GMTと書いた日時", "Wed, 2 Dec 2026 09:00:00 GMT"},
		{"Atomの日時", "2026-12-02T18:00:00+09:00"},
		{"前後に改行", "\n  2026-12-02T09:00:00Z\n"},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := parseDate(test.text); !got.Equal(want) {
				t.Errorf("parseDate(%q) = %v、期待した値は%v", test.text, got, want)
			}
		})
	}
}

func TestAgo(t *testing.T) {
	now := time.Date(2026, 12, 23, 12, 0, 0, 0, time.UTC)
	tests := []struct {
		date time.Time
		want string
	}{
		{now.Add(-59 * time.Second), "たった今"},
		{now.Add(-60 * time.Second), "1分前"},
		{now.Add(-23 * time.Hour), "23時間前"},
		{now.Add(-24 * time.Hour), "1日前"},
		{time.Time{}, "日時不明"},
	}
	for _, test := range tests {
		if got := ago(test.date, now); got != test.want {
			t.Errorf("ago(%v) = %q、期待した値は%q", test.date, got, test.want)
		}
	}
}
