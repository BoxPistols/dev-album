// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixReceiver: `package main

import "fmt"

type format interface {
	title() string
}

type atom struct {
	Title string
}

func (f *atom) title() string {
	return f.Title
}

func main() {
	var f format = atom{Title: "みなみ図書館"}
	fmt.Println(f.title())
}`,

  fixReceiverAnd: `package main

import "fmt"

type format interface {
	title() string
}

type atom struct {
	Title string
}

func (f *atom) title() string {
	return f.Title
}

func main() {
	var f format = &atom{Title: "みなみ図書館"}
	fmt.Println(f.title())
}`,

  fixReceiverPointer: `package main

import "fmt"

type format interface {
	title() string
}

type atom struct {
	Title string
}

func (f *atom) title() string {
	return f.Title
}

func main() {
	var f *format = &atom{Title: "みなみ図書館"}
	fmt.Println(f.title())
}`,

  fixReceiverValue: `package main

import "fmt"

type format interface {
	title() string
}

type atom struct {
	Title string
}

func (f atom) title() string {
	return f.Title
}

func main() {
	var f format = atom{Title: "みなみ図書館"}
	fmt.Println(f.title())
}`,
};
