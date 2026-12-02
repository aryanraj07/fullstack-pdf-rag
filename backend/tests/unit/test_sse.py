import json

from app.utils.sse import encode_sse


def test_encode_sse_format():
    payload = {
        "type": "token",
        "content": "Hello",
    }

    result = encode_sse(payload)

    assert result.startswith("data: ")
    assert result.endswith("\n\n")


def test_encode_sse_preserves_payload():
    payload = {
        "type": "token",
        "content": "Hello World",
    }

    result = encode_sse(payload)

    decoded = json.loads(result.removeprefix("data: "))

    assert decoded == payload


def test_encode_sse_unicode():
    payload = {
        "type": "token",
        "content": "नमस्ते",
    }

    result = encode_sse(payload)

    assert "नमस्ते" in result


def test_encode_empty_payload():
    assert encode_sse({}) == "data: {}\n\n"