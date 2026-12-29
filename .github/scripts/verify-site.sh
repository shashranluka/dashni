#!/usr/bin/env bash
# deploy-ის შემდეგ ამოწმებს, რომ საიტი და API გარედან პასუხობს.
# გამოყენება: verify-site.sh https://dashni.dosh.ge [წამი]
set -u

url="${1:?მიუთითე საიტის მისამართი}"
timeout="${2:-60}"
deadline=$((SECONDS + timeout))

# მთავარი გვერდი: 200 და აპის ჩასატვირთი HTML, რომ სხვა გვერდი (მაგ. Cloudflare-ის) საიტად არ ჩაითვალოს.
check_home() {
  local body
  body=$(curl -fsS -m 10 "$url/" 2>&1) || { echo "მთავარი გვერდი: $body"; return 1; }
  [[ "$body" == *'id="root"'* ]] || { echo "მთავარი გვერდი: მოულოდნელი შიგთავსი"; return 1; }
}

# API: ეს მისამართი ბაზიდან კითხულობს, ამიტომ ბაზის გათიშვასაც აჩვენებს.
check_api() {
  local out
  out=$(curl -fsS -m 10 -o /dev/null "$url/api/audio" 2>&1) || { echo "API: $out"; return 1; }
}

while true; do
  if problem=$(check_home && check_api); then
    echo "საიტი და API პასუხობს: $url"
    exit 0
  fi
  echo "$problem"
  if ((SECONDS >= deadline)); then
    echo "::error::საიტი $timeout წამში არ ამუშავდა: $problem"
    exit 1
  fi
  sleep 5
done
