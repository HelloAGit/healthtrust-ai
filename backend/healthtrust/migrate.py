"""Explicit additive schema install. No automatic migration at application startup."""
from .config import Config
from .store import Store

if __name__ == "__main__":
    import argparse
    from dotenv import load_dotenv
    parser = argparse.ArgumentParser()
    parser.add_argument("--env-file")
    args = parser.parse_args()
    if args.env_file: load_dotenv(args.env_file)
    store = Store(Config.from_env())
    from alembic import command
    from alembic.config import Config as AlembicConfig
    from pathlib import Path
    config = AlembicConfig()
    config.set_main_option("script_location", str(Path(__file__).parent.parent / "migrations"))
    with store.engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    store.engine.dispose()
