# final look: deep darks, clean whites, colours kept. python3 -I grade.py IN_DIR OUT_DIR a-b
import sys, os; from concurrent.futures import ProcessPoolExecutor; import numpy as np, cv2
cv2.setNumThreads(1)
def g(x):   # x BGR float 0..1
    L = (x @ np.array([.114, .587, .299], np.float32)); y = np.clip((L - .05) / (.90 - .05), 0, 1); s = y * y * (3 - 2 * y); n = .60 * y + .40 * s
    k = (n / np.maximum(L, 1e-3)); k = np.minimum(k, 1.5); r = x * k[..., None]; n = n[..., None]; sat = 1.06 - .10 * np.clip(1 - n * 4, 0, 1); return np.clip(n + (r - n) * sat, 0, 1)
def one(a): i, o = a; x = cv2.imread(i).astype(np.float32) / 255; cv2.imwrite(o, (g(x) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 96, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, 0x111111])
if __name__ == "__main__":
    I, O, r = sys.argv[1:4]; os.makedirs(O, exist_ok=True); a, b = map(int, r.split("-")); J = [(f"{I}/f_{f:05d}.jpg", f"{O}/f_{f:05d}.jpg") for f in range(a, b + 1)]; J = [j for j in J if os.path.exists(j[0])]
    with ProcessPoolExecutor(4) as ex: list(ex.map(one, J, chunksize=4))
    print(len(J))
