# Kustomize 실습 (10주차)

같은 base를 환경별 overlay로 다르게 렌더링합니다. 클러스터에 적용하지 않고 결과 YAML만 비교합니다.

```bash
kubectl kustomize overlays/dev
kubectl kustomize overlays/prod
diff <(kubectl kustomize overlays/dev) <(kubectl kustomize overlays/prod)
```

- base: 환경과 무관한 공통 Deployment·Service
- overlays/dev: study-dev Namespace, replicas 1, 이미지 v1
- overlays/prod: study-prod Namespace, replicas 3, 이미지 v2, 메모리 limit 256Mi

study-dev·study-prod Namespace는 만들지 않아도 렌더링은 됩니다. 실제로 apply -k 하려면 Namespace와 해당 이미지가 먼저 준비되어야 합니다.
