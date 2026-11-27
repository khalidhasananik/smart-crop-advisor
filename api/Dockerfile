FROM python:3.11.16-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py model.joblib meta.json ./
EXPOSE 7860
# Render sets $PORT; Hugging Face uses 7860.
CMD uvicorn app:app --host 0.0.0.0 --port ${PORT:-7860}
