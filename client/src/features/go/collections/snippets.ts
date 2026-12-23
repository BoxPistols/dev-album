// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixNil: `package main

import "fmt"

func main() {
	var seen map[string]bool
	seen["年末年始の営業時間"] = true
	fmt.Println(len(seen), "件を覚えました")
}`,

  fixNilMake: `package main

import "fmt"

func main() {
	seen := make(map[string]bool)
	seen["年末年始の営業時間"] = true
	fmt.Println(len(seen), "件を覚えました")
}`,

  fixNilNew: `package main

import "fmt"

func main() {
	seen := new(map[string]bool)
	seen["年末年始の営業時間"] = true
	fmt.Println(len(seen), "件を覚えました")
}`,

  fixNilSlice: `package main

import "fmt"

func main() {
	seen := []string{}
	seen["年末年始の営業時間"] = true
	fmt.Println(len(seen), "件を覚えました")
}`,
};
