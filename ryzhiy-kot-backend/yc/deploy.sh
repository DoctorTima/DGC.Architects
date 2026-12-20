#!/usr/bin/env bash
# «Рыжий кот» — развёртывание бэкенда в Yandex Cloud (запускать в Cloud Shell консоли).
# Идемпотентно: каталог ryzhiy-kot, YDB serverless rk-db, сервисный аккаунт rk-func,
# публичная функция rk-api (Python 3.12). Код берётся из GitHub (этот же каталог репозитория).
set -euo pipefail
BRANCH="${RK_BRANCH:-main}"
RAW="https://raw.githubusercontent.com/DoctorTima/DGC.Architects/${BRANCH}/ryzhiy-kot-backend/yc"
SITE_URL="${RK_SITE_URL:-https://doctortima.github.io/DGC.Architects/ryzhiy-kot/}"
FOLDER=ryzhiy-kot
J() { python3 -c "import sys,json; d=json.load(sys.stdin); print(eval(sys.argv[1]))" "$1"; }

CLOUD_ID="${RK_CLOUD_ID:-$(yc resource-manager cloud list --format json | J 'd[0]["id"]')}"
if ! yc resource-manager folder get --name "$FOLDER" --cloud-id "$CLOUD_ID" >/dev/null 2>&1; then
  yc resource-manager folder create --name "$FOLDER" --cloud-id "$CLOUD_ID" --description "Рыжий кот: расписание специалистов и заявки" >/dev/null
fi
FID=$(yc resource-manager folder get --name "$FOLDER" --cloud-id "$CLOUD_ID" --format json | J 'd["id"]')
echo "folder $FID"

if ! yc ydb database get --name rk-db --folder-id "$FID" >/dev/null 2>&1; then
  yc ydb database create --name rk-db --serverless --folder-id "$FID" --description "Рыжий кот: расписание и заявки" >/dev/null
fi
for i in $(seq 1 60); do
  ST=$(yc ydb database get --name rk-db --folder-id "$FID" --format json | J 'd["status"]')
  [ "$ST" = "RUNNING" ] && break; sleep 5
done
EP=$(yc ydb database get --name rk-db --folder-id "$FID" --format json | J 'd["endpoint"]')
YDB_ENDPOINT="${EP%%/?database=*}"
YDB_DATABASE="${EP#*database=}"
echo "ydb $YDB_ENDPOINT $YDB_DATABASE"

if ! yc iam service-account get --name rk-func --folder-id "$FID" >/dev/null 2>&1; then
  yc iam service-account create --name rk-func --folder-id "$FID" --description "Функция rk-api: доступ к YDB" >/dev/null
fi
SAID=$(yc iam service-account get --name rk-func --folder-id "$FID" --format json | J 'd["id"]')
yc resource-manager folder add-access-binding "$FID" --role ydb.editor --subject "serviceAccount:$SAID" >/dev/null 2>&1 || true
echo "sa $SAID"

if ! yc serverless function get --name rk-api --folder-id "$FID" >/dev/null 2>&1; then
  yc serverless function create --name rk-api --folder-id "$FID" --description "Рыжий кот: API записи и кабинета" >/dev/null
fi
yc serverless function allow-unauthenticated-invoke --name rk-api --folder-id "$FID" >/dev/null
FNID=$(yc serverless function get --name rk-api --folder-id "$FID" --format json | J 'd["id"]')

SRC="$HOME/rk-api"; mkdir -p "$SRC"
curl -sfL "$RAW/index.py?$(date +%s)" -o "$SRC/index.py"
curl -sfL "$RAW/requirements.txt?$(date +%s)" -o "$SRC/requirements.txt"
[ -f "$HOME/.rk_setup_key" ] || openssl rand -hex 24 > "$HOME/.rk_setup_key"
KEY=$(cat "$HOME/.rk_setup_key")

yc serverless function version create --function-id "$FNID" --runtime python312 --entrypoint index.handler \
  --memory 256m --execution-timeout 20s --source-path "$SRC" --service-account-id "$SAID" \
  --environment "YDB_ENDPOINT=$YDB_ENDPOINT,YDB_DATABASE=$YDB_DATABASE,SETUP_KEY=$KEY,SITE_URL=$SITE_URL" >/dev/null
URL="https://functions.yandexcloud.net/$FNID"
echo "url $URL"
echo "$URL" > "$HOME/.rk_api_url"

curl -s -X POST -H 'Content-Type: text/plain;charset=utf-8' -d "{\"a\":\"setup\",\"key\":\"$KEY\"}" "$URL" > "$HOME/rk_setup_last.json"
python3 - "$HOME/rk_setup_last.json" "$HOME/rk_setup.json" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
print('setup', 'ok' if d.get('ok') else d)
if d.get('adminLink'):  # ссылка администратора выдаётся один раз — сохраняем её отдельно
    json.dump(d, open(sys.argv[2], 'w'))
    print('ADMIN', d['adminLink'])
PY
curl -s "$URL?a=slots" | head -c 400; echo
echo DONE
