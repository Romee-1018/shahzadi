# SkinDisNet EfficientNet-B4 (run 1, stopped early; best checkpoint) results

## train (1205 images): accuracy 58.67%, macro-F1 0.583
```
                       precision    recall  f1-score   support

    Atopic Dermatitis      0.398     0.900     0.552        50
   Contact Dermatitis      0.594     0.422     0.494       322
               Eczema      0.741     0.475     0.579       337
              Scabies      0.635     0.844     0.724       243
Seborrheic Dermatitis      0.452     0.945     0.612        55
       Tinea Corporis      0.522     0.551     0.536       198

             accuracy                          0.587      1205
            macro avg      0.557     0.689     0.583      1205
         weighted avg      0.617     0.587     0.579      1205
```

## val (264 images): accuracy 40.53%, macro-F1 0.372
```
                       precision    recall  f1-score   support

    Atopic Dermatitis      0.125     0.200     0.154        10
   Contact Dermatitis      0.513     0.230     0.317        87
               Eczema      0.537     0.354     0.426        82
              Scabies      0.569     0.707     0.630        41
Seborrheic Dermatitis      0.273     0.400     0.324        15
       Tinea Corporis      0.256     0.724     0.378        29

             accuracy                          0.405       264
            macro avg      0.379     0.436     0.372       264
         weighted avg      0.472     0.405     0.401       264
```

## test (241 images): accuracy 34.44%, macro-F1 0.303
```
                       precision    recall  f1-score   support

    Atopic Dermatitis      0.042     0.100     0.059        10
   Contact Dermatitis      0.500     0.368     0.424        68
               Eczema      0.083     0.064     0.072        47
              Scabies      0.500     0.542     0.520        59
Seborrheic Dermatitis      0.280     0.778     0.412         9
       Tinea Corporis      0.357     0.312     0.333        48

             accuracy                          0.344       241
            macro avg      0.294     0.361     0.303       241
         weighted avg      0.363     0.344     0.345       241
```

Test confusion matrix (rows = true, columns = predicted):
```
                       Atopic Dermatitis  Contact Dermatitis  Eczema  Scabies  Seborrheic Dermatitis  Tinea Corporis
Atopic Dermatitis                      1                   0       4        1                      2               2
Contact Dermatitis                     3                  25      19       10                      3               8
Eczema                                 4                  11       3       11                      3              15
Scabies                                5                  10       7       32                      3               2
Seborrheic Dermatitis                  2                   0       0        0                      7               0
Tinea Corporis                         9                   4       3       10                      7              15
```
