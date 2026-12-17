BJT-Learn: gói tạo hình cảnh trên GPU thuê (SPEC-10)
==================================================

Gói gồm jobs.json (prompt + seed của từng ảnh), refs/ (ảnh mẫu nhân vật), gen.py, setup.sh, run.sh.
Gói KHÔNG chứa token hay khoá nào. Máy thuê không cần token của site.

1. Thuê máy trên Vast.ai
   - GPU: 1 x RTX 4090 (hoặc 3090), VRAM >= 16 GB. RTX 5090 cần image CUDA >= 12.8.
   - Image: PyTorch (CUDA >= 12.1). Đĩa >= 40 GB (model ~16 GB).
   - Chọn máy có tốc độ mạng tải xuống cao; SSH bật.

2. Trên Mac, chép gói lên (thay <port>, <host> theo trang Instances của Vast):
     scp -P <port> tools/art/vast/bundle.tgz root@<host>:/workspace/

3. SSH vào máy thuê rồi chạy:
     ssh -p <port> root@<host>
     cd /workspace && tar xzf bundle.tgz && cd bundle
     bash setup.sh        # kiểm tra mạng trước; lỗi mạng thì destroy, thuê máy khác
     # (setup.sh dừng nếu pip đổi torch của image: destroy, chọn image khác)

4. Chạy thử 3 ảnh trước, xem phong cách rồi mới chạy hết:
     bash run.sh --limit 3
   Trên Mac lấy ảnh về và nhập:
     rsync -a -e 'ssh -p <port>' root@<host>:/workspace/bundle/out/ tools/art/vast/out/
     node scripts/gen-art.mjs vast import tools/art/vast/out
   So 3 ảnh với ảnh Đề 1–2. Ổn thì trên máy thuê chạy hết (giữ máy trong lúc xem):
     bash run.sh          # chạy nền; đứt SSH vẫn chạy; gọi lại để xem tiếp
     bash run.sh status   # số ảnh đã có

5. Khi run.sh in "Xong" (có out/DONE), trên Mac lấy ảnh về (cả run.log):
     rsync -a -e 'ssh -p <port>' root@<host>:/workspace/bundle/out/ tools/art/vast/out/
     rsync -a -e 'ssh -p <port>' root@<host>:/workspace/bundle/run.log tools/art/vast/
   Kiểm tra số ảnh trong tools/art/vast/out rồi mới destroy máy trên trang Vast.

6. Trên Mac, nhập ảnh vào hàng đợi rồi duyệt theo SPEC-8 (2 reviewer):
     node scripts/gen-art.mjs vast import tools/art/vast/out
