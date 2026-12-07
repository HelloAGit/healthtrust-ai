FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --upgrade pip==26.3 && pip install --no-cache-dir -r requirements.txt && useradd --create-home app
COPY backend/ ./backend/
ENV PYTHONPATH=/app/backend
USER app
EXPOSE 8000
CMD ["uvicorn", "healthtrust.api:app", "--host", "0.0.0.0", "--port", "8000"]
