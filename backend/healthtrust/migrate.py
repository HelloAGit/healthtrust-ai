"""Explicit additive schema install. No automatic migration at application startup."""
from .config import Config
from .store import Base, Store

if __name__ == "__main__":
    store = Store(Config.from_env())
    Base.metadata.create_all(store.engine)
    store.engine.dispose()
