from __future__ import annotations

from dataclasses import dataclass, field

from fastapi.testclient import TestClient

import backend.app as app_module


@dataclass
class FakeMemory:
    added_batches: list[list[object]] = field(default_factory=list)

    async def add(self, messages: list[object]) -> None:
        self.added_batches.append(messages)


class FakeReply:
    def __init__(self, content: str) -> None:
        self._content = content

    def get_text_content(self) -> str:
        return self._content


class FakeAgent:
    def __init__(self, response_text: str) -> None:
        self.memory = FakeMemory()
        self.called_with = None
        self.response_text = response_text

    async def __call__(self, message: object) -> FakeReply:
        self.called_with = message
        return FakeReply(self.response_text)


def test_chat_returns_400_for_empty_messages() -> None:
    client = TestClient(app_module.app)
    response = client.post("/chat", json={"messages": []})
    assert response.status_code == 400
    assert response.json()["detail"] == "messages 不能为空"


def test_chat_returns_400_when_last_message_not_user() -> None:
    client = TestClient(app_module.app)
    response = client.post(
        "/chat",
        json={"messages": [{"role": "assistant", "content": "hi"}]},
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "最后一条消息必须是 user"


def test_chat_success_with_history(monkeypatch) -> None:
    fake_agent = FakeAgent("测试回复")

    monkeypatch.setattr(app_module, "load_settings", lambda: object())
    monkeypatch.setattr(app_module, "create_agent", lambda _settings: fake_agent)

    client = TestClient(app_module.app)
    response = client.post(
        "/chat",
        json={
            "messages": [
                {"role": "user", "content": "先前问题"},
                {"role": "assistant", "content": "先前回答"},
                {"role": "user", "content": "最新问题"},
            ]
        },
    )

    assert response.status_code == 200
    assert response.json() == {"content": "测试回复"}
    assert len(fake_agent.memory.added_batches) == 1
    assert len(fake_agent.memory.added_batches[0]) == 2
    assert fake_agent.called_with is not None
