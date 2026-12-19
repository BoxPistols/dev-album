// main.tsxの先頭でimportする。ほかのモジュールは読み込んだ時点でlocalStorageを読むものがあるので、
// 関数を呼ぶのではなく、このモジュールの評価そのもので差し替えを済ませる（importは書いた順に評価される）
import { installStorageFallback } from "./storage-fallback";

installStorageFallback(window);
