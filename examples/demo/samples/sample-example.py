# Python
from dataclasses import dataclass


@dataclass
class PreviewItem:
    key: str
    name: str


def previewable(name: str) -> bool:
    return name.rsplit(".", 1)[-1] in {"png", "md", "wav", "pdf"}


if __name__ == "__main__":
    print([previewable(n) for n in ("sample-a.png", "b.zip")])
