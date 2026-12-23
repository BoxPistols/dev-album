// このページのコード例。結果はrecorded.jsonにある（core/records.tsを参照）

export const SOURCES = {
  fixType: `package main

import (
	"fmt"
	"time"
)

func main() {
	hours := (3 * time.Hour).Hours()
	fmt.Println(hours + "時間前")
}`,

  fixTypeInt: `package main

import (
	"fmt"
	"time"
)

func main() {
	hours := (3 * time.Hour).Hours()
	fmt.Println(int(hours) + "時間前")
}`,

  fixTypeString: `package main

import (
	"fmt"
	"time"
)

func main() {
	hours := (3 * time.Hour).Hours()
	fmt.Println(string(hours) + "時間前")
}`,

  fixTypeSprintf: `package main

import (
	"fmt"
	"time"
)

func main() {
	hours := (3 * time.Hour).Hours()
	fmt.Println(fmt.Sprintf("%d時間前", int(hours)))
}`,
};
