package main

import (
	"bufio"
	"encoding/json"
	"io"
	"os"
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
