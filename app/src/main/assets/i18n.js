// SPDX-License-Identifier: GPL-3.0-only
// Copyright (c) 2026 XYUniverse
(function(){
const rows={
 settings:['Settings','Настройки','设置','設定'],
 language:['Language','Язык','语言','語言'],
 done:['Done','Готово','完成','完成'],
 original:['Original APK','Исходный APK','原版 APK','原版 APK'],
 originalNote:['Select the original Mekorama 1.7.2 APK. Only the verified original file is supported.','Выберите оригинальный APK Mekorama 1.7.2. Поддерживается только проверенный исходный файл.','选择原版 Mekorama 1.7.2。只支持已验证的原始文件。','選擇原版 Mekorama 1.7.2。僅支援已驗證的原始檔案。'],
 noFile:['No file selected','Файл не выбран','尚未选择文件','尚未選擇檔案'],
 choose:['Choose original APK','Выбрать исходный APK','选择原版 APK','選擇原版 APK'],
 build:['Build Mekit 1.5.9','Создать Mekit 1.5.9','生成 Mekit 1.5.9','產生 Mekit 1.5.9'],
 buildNote:['Everything runs offline on this device: verification, patching, texture generation and signing.','Всё выполняется на устройстве без интернета: проверка, применение патча, создание текстур и подпись.','本机离线处理，自动校验、应用补丁、动态修改贴图并签名。','在裝置上離線處理，自動驗證、套用補丁、動態修改貼圖並簽署。'],
 patch:['Apply patch','Применить патч','开始打补丁','開始套用補丁'],
 waiting:['Waiting for a file','Ожидание файла','等待选择文件','等待選擇檔案'],
 logEmpty:['Processing log will appear here.','Здесь появится журнал обработки.','处理日志将显示在这里。','處理記錄將顯示於此。'],
 export:['Export Mekit APK','Экспортировать Mekit APK','导出 Mekit APK','匯出 Mekit APK'],
 note:['Your device-local signing key is reused for future updates. Keep the Patcher and its app data; uninstalling or clearing its data may lose the key. Back up levels and saves if another Mekit with a different signature is installed.','Ключ подписи устройства используется для последующих обновлений. Сохраните Patcher и его данные: удаление приложения или очистка данных могут привести к потере ключа. Если установлен Mekit с другой подписью, сделайте резервную копию уровней и сохранений.','本机签名将持续用于后续更新。请保留 Patcher 及其应用数据；卸载或清除数据可能导致签名丢失。若手机已有不同签名的 Mekit，请先备份关卡与存档。','裝置上的簽署金鑰會持續用於後續更新。請保留 Patcher 及其應用程式資料；解除安裝或清除資料可能導致金鑰遺失。若已安裝不同簽章的 Mekit，請先備份關卡與存檔。'],
 offline:['Offline','Офлайн','离线','離線'],
 selected:['APK selected; ready for verification','APK выбран; готов к проверке','已选择 APK，等待校验','已選擇 APK，等待驗證'],
 processing:['Processing. Please keep the app open…','Обработка. Не закрывайте приложение…','正在处理，请勿退出应用…','正在處理，請勿離開應用程式…'],
 wrongSize:['This is not the verified original Mekorama 1.7.2 APK.','Это не проверенный оригинальный APK Mekorama 1.7.2.','这不是已验证的 1.7.2 原版 APK。','這不是已驗證的 1.7.2 原版 APK。'],
 success:['Built successfully! Ready to export.','Сборка завершена! Можно экспортировать.','生成成功！可导出 APK','產生成功！可匯出 APK'],
 size:['Output size: {0} MiB','Размер файла: {0} МиБ','输出大小：{0} MiB','輸出大小：{0} MiB'],
 failed:['Processing failed: {0}','Ошибка обработки: {0}','处理失败：{0}','處理失敗：{0}'],
 exporting:['Choose where to save the APK…','Выберите место сохранения APK…','请选择 APK 保存位置…','請選擇 APK 儲存位置…'],
 exportError:['Export failed: {0}','Ошибка экспорта: {0}','导出失败：{0}','匯出失敗：{0}'],
 exported:['APK exported successfully.','APK успешно экспортирован.','APK 导出成功。','APK 匯出成功。'],
 exportCanceled:['Export canceled.','Экспорт отменён.','已取消导出。','已取消匯出。'],
 exportFailed:['Could not save the APK. Try exporting again.','Не удалось сохранить APK. Повторите экспорт.','无法保存 APK，请重新导出。','無法儲存 APK，請重新匯出。'],
 hashError:['Original APK verification failed. Use the specified original Mekorama 1.7.2 APK.','Проверка исходного APK не пройдена. Используйте указанный оригинальный APK Mekorama 1.7.2.','原版 APK 校验失败：请使用指定的 Mekorama 1.7.2 原版文件。','原版 APK 驗證失敗：請使用指定的 Mekorama 1.7.2 原版檔案。'],
 verifiedHash:['Original SHA-256 verified','SHA-256 исходного файла проверен','原版 SHA-256 校验通过','原版 SHA-256 驗證通過'],
 verified:['Verified {0}','Проверено: {0}','已验证 {0}','已驗證 {0}'],
 atlas:['Textures generated dynamically (no bundled atlas)','Текстуры созданы динамически (без встроенного атласа)','贴图已动态生成（无内置图片）','貼圖已動態產生（無內建圖片）'],
 verifiedUpdate:['Verified 1.5.9 update: {0}','Обновление 1.5.9 проверено: {0}','已验证 1.5.9 更新：{0}','已驗證 1.5.9 更新：{0}'],
 removed:['Removed built-in Story / Master levels ({0} files)','Удалены встроенные уровни Story / Master (файлов: {0})','已移除 Story / Master 内置关卡（{0} 个文件）','已移除 Story / Master 內建關卡（{0} 個檔案）'],
 certificateError:['Could not read the local signing certificate','Не удалось прочитать локальный сертификат подписи','无法读取本机签名证书','無法讀取本機簽署憑證'],
 keyError:['Local signing key verification failed','Проверка локального ключа подписи не пройдена','本机签名密钥校验失败','本機簽署金鑰驗證失敗'],
 certMismatch:['Certificate mismatch','Сертификаты не совпадают','证书不一致','憑證不一致'],
 migrated:['Alpha signing key preserved and migrated to Android Keystore','Ключ подписи Alpha сохранён и перенесён в Android Keystore','已保留 Alpha 签名并迁移到 Android Keystore','已保留 Alpha 簽章並移轉至 Android Keystore'],
 legacy:['Original Alpha key preserved for update compatibility','Исходный ключ Alpha сохранён для совместимости обновлений','已保留原有 Alpha 签名（兼容旧版更新）','已保留原有 Alpha 簽章（相容舊版更新）'],
 persistent:['Using persistent device-local Android Keystore signing key','Используется постоянный ключ подписи Android Keystore','使用本机 Android Keystore 持久签名','使用本機 Android Keystore 持久簽署金鑰'],
 fingerprint:['Signing fingerprint: {0}','Отпечаток подписи: {0}','签名指纹：{0}','簽章指紋：{0}'],
 signed:['APK Signature Scheme v2 signing complete','Подпись APK по схеме v2 завершена','APK Signature Scheme v2 签名完成','APK Signature Scheme v2 簽署完成']
};
const languages=['en','ru','zh-CN','zh-TW'];
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch(_){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,v)}catch(_){}};
let lang=read('mekit-ui-language','en');if(!languages.includes(lang))lang='en';
globalThis.PatcherI18n={
 languages,rows,get language(){return lang},
 setLanguage(v){if(languages.includes(v)){lang=v;save('mekit-ui-language',v)}},
 t(k,...a){return (rows[k]?.[languages.indexOf(lang)]??k).replace(/\{(\d+)\}/g,(_,n)=>String(a[n]??''))}
};
})();
