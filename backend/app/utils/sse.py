import json


def encode_sse(payload: dict) -> str:

    return (
        f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"
    )