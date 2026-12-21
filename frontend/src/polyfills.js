// iOS 12-ის Safari-ს (მაგ. iPad mini 2) ზოგი ახალი ფუნქცია არ აქვს. აქ მხოლოდ იმას
// ვამატებთ, რაც აკლია: ახალ ბრაუზერებში არაფერი იცვლება.

if (!Promise.allSettled) {
  Promise.allSettled = (promises) =>
    Promise.all(
      Array.from(promises, (promise) =>
        Promise.resolve(promise).then(
          (value) => ({ status: "fulfilled", value }),
          (reason) => ({ status: "rejected", reason }),
        ),
      ),
    );
}
