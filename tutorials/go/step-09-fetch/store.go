package main

import (
	"bufio"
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
