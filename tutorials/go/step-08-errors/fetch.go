package main

import "os"

// fetchFeedは、フィードのファイルを開いて読む。
func fetchFeed(path string) (Feed, error) {
	file, err := os.Open(path)
	if err != nil {
		return Feed{}, err
	}
	defer file.Close()
	return parseFeed(file)
}
