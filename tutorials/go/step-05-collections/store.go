package main

import (
	"bufio"
	"fmt"
	"os"
)

// listSitesは、sites.txtのサイトを1つずつ表示し、いくつあったかを返す。
func listSites(path string) (int, error) {
	file, err := os.Open(path)
	if err != nil {
		return 0, err
	}
	defer file.Close()

	count := 0
	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		if place, name, ok := parseSite(scanner.Text()); ok {
			count++
			fmt.Printf("%d. %s（%s）\n", count, name, place)
		}
	}
	return count, scanner.Err()
}
