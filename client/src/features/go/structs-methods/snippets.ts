// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixPointer: `package main

import (
	"encoding/xml"
	"fmt"
)

type rss2 struct {
	Title string \`xml:"channel>title"\`
}

func main() {
	data := []byte("<rss><channel><title>駅前カフェ</title></channel></rss>")
	var file rss2
	if err := xml.Unmarshal(data, file); err != nil {
		panic(err)
	}
	fmt.Println(file.Title)
}`,

  fixPointerAnd: `package main

import (
	"encoding/xml"
	"fmt"
)

type rss2 struct {
	Title string \`xml:"channel>title"\`
}

func main() {
	data := []byte("<rss><channel><title>駅前カフェ</title></channel></rss>")
	var file rss2
	if err := xml.Unmarshal(data, &file); err != nil {
		panic(err)
	}
	fmt.Println(file.Title)
}`,

  fixPointerStar: `package main

import (
	"encoding/xml"
	"fmt"
)

type rss2 struct {
	Title string \`xml:"channel>title"\`
}

func main() {
	data := []byte("<rss><channel><title>駅前カフェ</title></channel></rss>")
	var file rss2
	if err := xml.Unmarshal(data, *file); err != nil {
		panic(err)
	}
	fmt.Println(file.Title)
}`,

  fixPointerNil: `package main

import (
	"encoding/xml"
	"fmt"
)

type rss2 struct {
	Title string \`xml:"channel>title"\`
}

func main() {
	data := []byte("<rss><channel><title>駅前カフェ</title></channel></rss>")
	var file *rss2
	if err := xml.Unmarshal(data, file); err != nil {
		panic(err)
	}
	fmt.Println(file.Title)
}`,
};
