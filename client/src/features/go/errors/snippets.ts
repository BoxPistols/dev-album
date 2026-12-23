// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixIs: `package main

import (
	"fmt"
	"io/fs"
	"os"
)

func open(path string) error {
	_, err := os.Open(path)
	return fmt.Errorf("お気に入りを読めません: %w", err)
}

func main() {
	err := open("sites.txt")
	if err == fs.ErrNotExist {
		fmt.Println("ファイルがありません")
		return
	}
	panic(err)
}`,

  fixIsType: `package main

import (
	"fmt"
	"io/fs"
	"os"
)

func open(path string) error {
	_, err := os.Open(path)
	return fmt.Errorf("お気に入りを読めません: %w", err)
}

func main() {
	err := open("sites.txt")
	if err.Error() == fs.ErrNotExist.Error() {
		fmt.Println("ファイルがありません")
		return
	}
	panic(err)
}`,

  fixIsText: `package main

import (
	"fmt"
	"os"
	"strings"
)

func open(path string) error {
	_, err := os.Open(path)
	return fmt.Errorf("お気に入りを読めません: %w", err)
}

func main() {
	err := open("sites.txt")
	if strings.Contains(err.Error(), "no such file") {
		fmt.Println("ファイルがありません")
		return
	}
	panic(err)
}`,

  fixIsIs: `package main

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
)

func open(path string) error {
	_, err := os.Open(path)
	return fmt.Errorf("お気に入りを読めません: %w", err)
}

func main() {
	err := open("sites.txt")
	if errors.Is(err, fs.ErrNotExist) {
		fmt.Println("ファイルがありません")
		return
	}
	panic(err)
}`,
};
