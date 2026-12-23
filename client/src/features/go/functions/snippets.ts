// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixErr: `package main

import (
	"fmt"
	"io"
	"os"
)

func main() {
	file, err := os.Open("sites.txt")
	defer file.Close()
	data, _ := io.ReadAll(file)
	fmt.Println(len(data), "バイトを読みました")
}`,

  fixErrOne: `package main

import (
	"fmt"
	"io"
	"os"
)

func main() {
	file := os.Open("sites.txt")
	defer file.Close()
	data, _ := io.ReadAll(file)
	fmt.Println(len(data), "バイトを読みました")
}`,

  fixErrBlank: `package main

import (
	"fmt"
	"io"
	"os"
)

func main() {
	file, _ := os.Open("sites.txt")
	defer file.Close()
	data, _ := io.ReadAll(file)
	fmt.Println(len(data), "バイトを読みました")
}`,

  fixErrCheck: `package main

import (
	"fmt"
	"io"
	"os"
)

func main() {
	file, err := os.Open("sites.txt")
	if err != nil {
		fmt.Println("読めません:", err)
		return
	}
	defer file.Close()
	data, _ := io.ReadAll(file)
	fmt.Println(len(data), "バイトを読みました")
}`,
};
