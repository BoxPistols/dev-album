package main

import (
	"bufio"
	"encoding/json"
	"errors"
	"io"
	"io/fs"
	"os"
	"strings"
)

// readSitesは、sites.txtを読む。
func readSites(path string) ([]Site, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	var sites []Site
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		if site, ok := parseSite(scanner.Text()); ok {
			sites = append(sites, site)
		}
	}
	return sites, scanner.Err()
}

// appendSiteは、sites.txtの最後に1行足す。
func appendSite(path string, site Site) error {
	data, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	text := string(data)
	if text != "" && !strings.HasSuffix(text, "\n") {
		text += "\n"
	}
	return replaceFile(path, []byte(text+site.URL+" "+site.Name+"\n"))
}

// removeSiteは、sites.txtからそのサイトの行を除く。ほかの行は変えない。
func removeSite(path, url string) error {
	data, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	var kept strings.Builder
	for line := range strings.Lines(string(data)) {
		if site, ok := parseSite(line); ok && site.URL == url {
			continue
		}
		kept.WriteString(line)
	}
	return replaceFile(path, []byte(kept.String()))
}

// decodeJSONは、JSONをT型の値として読む。
func decodeJSON[T any](r io.Reader) (T, error) {
	var value T
	err := json.NewDecoder(r).Decode(&value)
	return value, err
}

// loadJSONは、JSONのファイルをT型の値として読む。
func loadJSON[T any](path string) (T, error) {
	file, err := os.Open(path)
	if err != nil {
		var zero T
		return zero, err
	}
	defer file.Close()
	return decodeJSON[T](file)
}

// saveJSONは、値をJSONのファイルに書く。
func saveJSON(path string, value any) error {
	data, err := json.MarshalIndent(value, "", "  ")
	if err != nil {
		return err
	}
	return replaceFile(path, data)
}

// replaceFileは、別の名前で書き終えてから、元のファイルと入れ替える。
// 書いている途中で止まっても、前の中身が残る。
func replaceFile(path string, data []byte) error {
	temp := path + ".tmp"
	if err := os.WriteFile(temp, data, 0o600); err != nil {
		return err
	}
	return os.Rename(temp, path)
}
